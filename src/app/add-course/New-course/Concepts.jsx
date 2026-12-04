"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CldUploadWidget } from "next-cloudinary";
import React, { useState } from "react";

const Concepts = ({ lecture, setLecture }) => {
  const handleAddLecture = () => {
    setLecture((prevLecture) => [
      ...prevLecture,
      {
        title: "",
        videoUrl: "",
        freePreview: false,
        public_id: "",
        duration: "",
      },
    ]);
  };

  const handleTitleChange = (event, index) => {
    const updatedLectures = lecture.map((lec, i) =>
      i === index ? { ...lec, title: event.target.value } : lec
    );
    setLecture(updatedLectures);
  };

  const handleFreePreviewChange = (index) => {
    const updatedLectures = lecture.map((lec, i) =>
      i === index ? { ...lec, freePreview: !lec.freePreview } : lec
    );
    setLecture(updatedLectures);
  };

  const handleVideoUploadSuccess = (info, index) => {
    const updatedLectures = lecture.map((lec, i) =>
      i === index
        ? {
            ...lec,
            videoUrl: info.secure_url,
            public_id: info.public_id,
            duration: info.duration,
            title: info.original_filename || lec.title,
          }
        : lec
    );
    setLecture(updatedLectures);
  };

  // Bulk upload: the widget fires onSuccess once per file, so append each as its own lecture.
  // Functional update because several files can finish close together.
  const handleBulkUploadSuccess = (info) => {
    setLecture((prev) => {
      const newLecture = {
        title: info.original_filename || "",
        videoUrl: info.secure_url,
        freePreview: false,
        public_id: info.public_id,
        duration: info.duration,
      };
      // Fill the first empty placeholder lecture before appending new ones
      const emptyIndex = prev.findIndex((lec) => !lec.videoUrl && !lec.title);
      if (emptyIndex === -1) return [...prev, newLecture];
      return prev.map((lec, i) => (i === emptyIndex ? newLecture : lec));
    });
  };

  // Swap a lecture with its neighbour (dir -1 = up, 1 = down)
  const handleMoveLecture = (index, dir) => {
    setLecture((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleRemoveLecture = (index) => {
    setLecture((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Add Course Lectures ({lecture.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleAddLecture}
              className=" bg-primary text-white">
              Add Lecture
            </Button>
            <CldUploadWidget
              uploadPreset="ml_default"
              options={{ multiple: true, resourceType: "video", maxFiles: 50 }}
              onSuccess={({ event, info }) => {
                if (event === "success") handleBulkUploadSuccess(info);
              }}>
              {({ open }) => (
                <Button
                  onClick={() => open()}
                  className="bg-secondary text-white">
                  Bulk upload videos
                </Button>
              )}
            </CldUploadWidget>
          </div>
          <div className=" my-2">
            {lecture.map((lec, index) => (
              <div key={index} className="border p-5 my-2 rounded-md">
                <div className="md:flex gap-5 items-center">
                  <h3 className=" font-semibold">Lecture {index + 1}</h3>
                  <Input
                    name={`title${index + 1}`}
                    placeholder="Write course title"
                    value={lec.title}
                    className="max-w-96 my-3 md:my-0"
                    onChange={(event) => handleTitleChange(event, index)}
                  />
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={lec.freePreview}
                      onCheckedChange={() => handleFreePreviewChange(index)}
                      id={`freePreview${index + 1}`}
                    />
                    <Label htmlFor={`freePreview${index + 1}`}>
                      Free Preview
                    </Label>
                  </div>
                  <div className="flex gap-2 md:ml-auto mt-3 md:mt-0">
                    <Button
                      variant="outline"
                      disabled={index === 0}
                      aria-label={`Move lecture ${index + 1} up`}
                      onClick={() => handleMoveLecture(index, -1)}>
                      ↑ Up
                    </Button>
                    <Button
                      variant="outline"
                      disabled={index === lecture.length - 1}
                      aria-label={`Move lecture ${index + 1} down`}
                      onClick={() => handleMoveLecture(index, 1)}>
                      ↓ Down
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleRemoveLecture(index)}>
                      Remove
                    </Button>
                  </div>
                </div>
                <CldUploadWidget
                  uploadPreset="ml_default"
                  onSuccess={({ event, info }) => {
                    if (event === "success") {
                      handleVideoUploadSuccess(info, index);
                    }
                  }}>
                  {({ open }) => (
                    <div className="md:flex items-center gap-3 border rounded-md mt-4">
                      {lec.videoUrl ? (
                        <Button
                          className="bg-secondary text-white"
                          onClick={() => open()}>
                          Replace video file
                        </Button>
                      ) : (
                        <Button variant="secondary" onClick={() => open()}>
                          Upload video file
                        </Button>
                      )}
                      {lec.videoUrl ? (
                        <a>{lec.title}</a>
                      ) : (
                        <h1 className="mt-1 md:mt-0">No chosen file yet</h1>
                      )}
                    </div>
                  )}
                </CldUploadWidget>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Concepts;
